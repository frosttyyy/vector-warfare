// Version: main.sub.small.build. main = a new game generation, sub = a large change, small = a small change; build counts every pushed
// build and never goes back. `npm run build-number` raises BUILD. The only place the game reads its version from (AGENTS.md §7).
LL.VERSION = '2.7.0';
LL.BUILD = 46;
LL.FULL_VERSION = LL.VERSION + '.' + LL.BUILD;
// SHA-256 of `<full version>|<test mode code>`. The code is new for every build and is never committed (AGENTS.md §7).
LL.TEST_LOCK = '2ecc8c0d20e59910bf2dd36d39ccb7011a3b0e71e3c1e9e083d58373336e2810';
