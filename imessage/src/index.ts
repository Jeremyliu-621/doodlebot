// Step 1 of the iMessage doodlebot: find out what an iMessage drawing looks like when it arrives.
// Every message is logged; attachments (drawings, photos) are saved to probes/ so we can look at them,
// and the bot replies with what it got. No doodle guessing yet.
import { mkdir, writeFile } from 'node:fs/promises';
import { Spectrum } from 'spectrum-ts';
import { imessage } from '@spectrum-ts/imessage';

const app = await Spectrum({
  projectId: process.env.PROJECT_ID!,
  projectSecret: process.env.PROJECT_SECRET!,
  providers: [imessage.config()],
});

await mkdir('probes', { recursive: true });
console.log('listening. text the Photon number a drawing.');

for await (const [space, message] of app.messages) {
  const c = message.content;
  console.log(new Date().toISOString(), c.type, c.type === 'attachment' ? `${c.mimeType} ${c.name} ${c.size ?? '?'}B` : '');
  if (c.type === 'attachment') {
    const bytes = await c.read();
    const file = `probes/${Date.now()}-${c.name.replace(/[^\w.-]/g, '_')}`;
    await writeFile(file, bytes);
    console.log('  saved', file);
    await space.send(`got a ${c.mimeType} (${bytes.length} bytes). saved it.`);
  } else if (c.type === 'text') {
    await space.send('send me a drawing ✏️');
  } else {
    // Drawings might arrive as something other than an attachment; dump it to see.
    await writeFile(`probes/${Date.now()}-${c.type}.json`, JSON.stringify(c, null, 2));
    await space.send(`got a "${c.type}" message. saved it.`);
  }
}
