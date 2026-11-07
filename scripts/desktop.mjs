import {createServer} from 'vite';
import {spawn} from 'node:child_process';
import electron from 'electron';

// Bind the fixed loopback origin before starting Electron. A busy port fails
// before a window opens; a stable origin preserves local session storage.
const server=await createServer({server:{host:'127.0.0.1',port:5173,strictPort:true}});
await server.listen();
const address=server.httpServer?.address();
if(!address || typeof address==='string') {await server.close();throw new Error('Could not bind local development server');}
const url=`http://127.0.0.1:${address.port}/`;
console.log(`RhythmGarden development server: ${url}`);
const child=spawn(electron,['.','--dev'],{stdio:'inherit',env:{...process.env,RG_DEV_URL:url}});
let closing=false;
async function close(code=0){if(closing)return;closing=true;if(child.exitCode===null&&!child.killed)child.kill();await server.close();process.exitCode=code;}
child.once('error',error=>{console.error(error);void close(1)});
child.once('exit',code=>void close(code??0));
process.once('SIGINT',()=>void close());
process.once('SIGTERM',()=>void close());
