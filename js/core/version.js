// Version: main.sub.small.build. main = a new game generation, sub = a large change, small = a small change; build counts every pushed
// build and never goes back. `npm run build-number` raises BUILD. The only place the game reads its version from (AGENTS.md §7).
LL.VERSION = '2.6.2';
LL.BUILD = 43;
LL.FULL_VERSION = LL.VERSION + '.' + LL.BUILD;
