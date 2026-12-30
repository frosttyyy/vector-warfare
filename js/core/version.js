// Version: main.sub.small.build. main = a new game generation, sub = a large change, small = a small change; build counts every pushed
// build and never goes back. `npm run build-number` raises BUILD. The only place the game reads its version from (AGENTS.md §7).
LL.VERSION = '3.0.0';
LL.BUILD = 62;
LL.FULL_VERSION = LL.VERSION + '.' + LL.BUILD;
// SHA-256 of `<full version>|<test mode code>`. The code is new for every build and is never committed (AGENTS.md §7).
LL.TEST_LOCK = '1f5395143d0ab8c4d4e6156d4a47234a00bcc29f39689b91f01187048c9c403d';
