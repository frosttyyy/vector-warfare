// Version: main.sub.small.build. main = a new game generation, sub = a large change, small = a small change; build counts every pushed
// build and never goes back. `npm run build-number` raises BUILD. The only place the game reads its version from (AGENTS.md §7).
LL.VERSION = '2.7.0';
LL.BUILD = 55;
LL.FULL_VERSION = LL.VERSION + '.' + LL.BUILD;
// SHA-256 of `<full version>|<test mode code>`. The code is new for every build and is never committed (AGENTS.md §7).
LL.TEST_LOCK = 'b75aa8c5198b24aabbbb0ecb63c2efb133f5c85fb18bfb4a4dfc7a6e9b8d166e';
