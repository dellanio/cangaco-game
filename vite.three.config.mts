import { defineConfig } from 'vite';
import { execFileSync } from 'node:child_process';
const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
export default defineConfig({define:{__COMMIT_DO_BUILD__:JSON.stringify(commit)},build:{outDir:'dist-three',rolldownOptions:{input:'three.html'}}});
