import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// Existing setup accepts only a guarded, synthetic local SQLite database.
const result=spawnSync(process.execPath,['scripts/setup.mjs'],{
  cwd:fileURLToPath(new URL('../v2/',import.meta.url)),stdio:'inherit',
});
if(result.error)throw result.error;
process.exitCode=result.status??1;
