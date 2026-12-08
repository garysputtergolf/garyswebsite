// The preview repo has no Instagram credentials. Mirror the public feed that
// Gary's production workflow already publishes, including its local images.
const fs = require('node:fs/promises');
const path = require('node:path');

const source = 'https://www.garysfamilyresort.com';
const root = path.resolve(__dirname, '..');
const feedPath = path.join(root, 'assets/instagram_feed.json');
const imagesPath = path.join(root, 'assets/ig_media');

async function get(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    return response;
}

async function writeIfChanged(file, content) {
    const previous = await fs.readFile(file).catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
    });
    if (previous && previous.equals(content)) return false;
    const temporary = `${file}.tmp`;
    await fs.writeFile(temporary, content);
    await fs.rename(temporary, file);
    return true;
}

async function main() {
    const feed = Buffer.from(await (await get(`${source}/assets/instagram_feed.json`)).arrayBuffer());
    const data = JSON.parse(feed.toString('utf8'));
    if (!Array.isArray(data.data) || data.data.length === 0) {
        throw new Error('The published Instagram feed has no posts; keeping the previous snapshot.');
    }

    const posts = data.data.slice(0, 4);
    const images = await Promise.all(posts.map(async post => {
        if (!/^\d+$/.test(String(post.id))) throw new Error('Instagram post has an invalid ID.');
        const response = await get(`${source}/assets/ig_media/${post.id}.jpg`);
        if (!(response.headers.get('content-type') || '').startsWith('image/')) {
            throw new Error(`Instagram image ${post.id} was not an image.`);
        }
        return { id: post.id, content: Buffer.from(await response.arrayBuffer()) };
    }));

    await fs.mkdir(imagesPath, { recursive: true });
    let changed = false;
    for (const image of images) {
        changed = await writeIfChanged(path.join(imagesPath, `${image.id}.jpg`), image.content) || changed;
    }
    changed = await writeIfChanged(feedPath, feed) || changed;
    console.log(changed ? 'Preview Instagram feed updated from Gary’s live site.' : 'Preview Instagram feed is current.');
}

main().catch(error => {
    console.error('Instagram preview sync failed:', error);
    process.exitCode = 1;
});
