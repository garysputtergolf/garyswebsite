#!/bin/bash

# Fetch the latest media from Instagram using the Graph API
# The secrets are passed in as environment variables

if [ -z "$INSTAGRAMACCESSTOKEN" ]; then
  echo "Error: INSTAGRAMACCESSTOKEN is not set"
  exit 1
fi

# Helper function for curl with retries
fetch_with_retry() {
  local url="$1"
  local output="$2"
  local retries=3
  local wait=2
  local count=0

  while [ $count -lt $retries ]; do
    if [ -n "$output" ]; then
      curl -s -f -o "$output" "$url"
      if [ $? -eq 0 ]; then return 0; fi
    else
      local res
      res=$(curl -s -f "$url")
      if [ $? -eq 0 ] && [ -n "$res" ]; then
        # For Instagram API, check for internal errors in JSON
        local err
        err=$(echo "$res" | jq -r '.error.message // empty' 2>/dev/null)
        if [ -z "$err" ]; then
          echo "$res"
          return 0
        fi
      fi
    fi

    count=$((count + 1))
    if [ $count -lt $retries ]; then
      echo "Attempt $count failed. Retrying in ${wait}s..." >&2
      sleep $wait
      wait=$((wait * 2))
    fi
  done
  return 1
}

echo "Fetching Instagram feed..."
response=$(fetch_with_retry "https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,thumbnail_url&access_token=${INSTAGRAMACCESSTOKEN}")

if [ $? -ne 0 ]; then
  echo "Error: Failed to fetch from Instagram API after multiple attempts"
  exit 1
fi

if ! echo "$response" | jq -e '.data | type == "array" and length > 0' >/dev/null; then
  echo "Error: Instagram returned no posts. Keeping the existing feed."
  exit 1
fi

TMP_DIR=$(mktemp -d)
trap 'rm -rf -- "$TMP_DIR"' EXIT
TMP_JSON="$TMP_DIR/feed.json"
echo "$response" | jq '{data: [.data | limit(4; .[]) | del(.media_url, .thumbnail_url)]}' > "$TMP_JSON"

# --- Token Renewal Section ---
# Instagram long-lived tokens expire after 60 days. 
# They can be refreshed if they are at least 24 hours old.
# We automate this here to keep the token alive indefinitely.

if [ -n "$GH_TOKEN" ]; then
  echo "Attempting to refresh Instagram access token..."
  
  # Fetch the refreshed token
  RESPONSE=$(fetch_with_retry "https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=$INSTAGRAMACCESSTOKEN")

  # Extract the new token using jq
  NEW_TOKEN=$(echo "$RESPONSE" | jq -r '.access_token // empty' 2>/dev/null)

  # A refresh may extend the same token in place, so only update the secret
  # when Instagram actually returns a different token.
  if [ -n "$NEW_TOKEN" ] && [ "$NEW_TOKEN" != "null" ]; then
    if [ "$NEW_TOKEN" = "$INSTAGRAMACCESSTOKEN" ]; then
      echo "Instagram token renewed without a secret change."
    elif echo "$NEW_TOKEN" | gh secret set INSTAGRAMACCESSTOKEN --repo "$GITHUB_REPOSITORY"; then
      echo "Successfully refreshed and updated the Instagram access token secret."
    else
      echo "::warning::Instagram token refresh succeeded, but GH_PAT cannot update the repository secret. The feed will continue using the current token until its GitHub permissions are fixed."
    fi
  else
    # If it's not time to refresh yet, Instagram returns an error or the same token.
    # We don't want to fail the whole script, so we just log it.
    echo "Instagram token renewal was not available this run."
  fi
else
  echo "GH_TOKEN not set. Skipping token renewal step."
fi

# Always reach token renewal, even when no new posts were published.
if [ -f "assets/instagram_feed.json" ] && cmp -s "$TMP_JSON" assets/instagram_feed.json; then
  echo "No new Instagram posts detected."
  exit 0
fi

# Download every new image before changing the feed that visitors will read.
post_count=0
while IFS= read -r post; do
  post_count=$((post_count + 1))
  id=$(echo "$post" | jq -r '.id')
  if ! [[ "$id" =~ ^[0-9]+$ ]]; then
    echo "Error: Instagram returned an invalid post ID."
    exit 1
  fi
  media_type=$(echo "$post" | jq -r '.media_type')
  if [ "$media_type" = "VIDEO" ]; then
    url=$(echo "$post" | jq -r '.thumbnail_url // .media_url')
  else
    url=$(echo "$post" | jq -r '.media_url')
  fi
  if [ -z "$url" ] || [ "$url" = "null" ] || ! fetch_with_retry "$url" "$TMP_DIR/$id.jpg"; then
    echo "Error: Could not download Instagram image $id. Keeping the existing feed."
    exit 1
  fi
done < <(echo "$response" | jq -c '.data | limit(4; .[])')

if [ "$post_count" -eq 0 ]; then
  echo "Error: Instagram returned no downloadable posts. Keeping the existing feed."
  exit 1
fi

mkdir -p assets/ig_media
for image in "$TMP_DIR"/*.jpg; do
  if ! mv "$image" assets/ig_media/; then
    echo "Error: Could not install Instagram image. Keeping the existing feed."
    exit 1
  fi
done
if ! mv "$TMP_JSON" assets/instagram_feed.json; then
  echo "Error: Could not install the Instagram feed."
  exit 1
fi
echo "Successfully updated the Instagram feed and images."
