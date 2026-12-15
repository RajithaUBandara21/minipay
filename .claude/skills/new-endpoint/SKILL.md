---
description: Adds a new API endpoint following MiniPay conventions. Use when the user asks for a new endpoint or route.
argument-hint: <describe the endpoint>
---

Add the endpoint described in: $ARGUMENTS

Steps:
1. Read CLAUDE.md and follow the money rules.
2. Write the Jest + supertest tests FIRST and show them to me.
3. Implement the route, using parameterised SQL and a transaction if money moves.
4. Run npm test and fix failures. Never weaken a test to make it pass.
5. Finish with a 3-bullet summary of what changed.