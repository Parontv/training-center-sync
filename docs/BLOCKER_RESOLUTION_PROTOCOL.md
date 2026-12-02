# Blocker resolution protocol — Training Center

This protocol applies to the seven-phase Training Center roadmap.

## Operating rule
A blocked phase is not considered abandoned. Work continues on any non-blocked subtask, and a documented workaround or alternate path is pursued until the phase is accepted or a genuinely non-delegable user action is required.

## Resolution loop
1. Diagnose and reproduce the blocker; distinguish access, implementation, CI, provider, configuration and permission failures.
2. Search for a direct solution within current authorized tools and access.
3. If unavailable, evaluate alternate interfaces, workflows, hosting, test harnesses or architectures while preserving data security and read-only requirements.
4. Parallelize safe repository-only tasks that do not depend on the blocked gate.
5. If user intervention is unavoidable, provide the smallest precise action with evidence, and a clear way to verify completion.
6. Resume immediately at the blocked gate after the intervention. Do not restart the roadmap or require unrelated user tasks.
7. Update the roadmap, test evidence and acceptance status.

## Constraints
- Never fabricate a successful live test or access.
- Do not expose secrets in code, logs, reports or chat.
- No production deployment, D1 mutation, sync changes, destructive operation, or PR merge without explicit user authorization.
- Prefer read-only and reversible alternatives.
- Keep CI green, and repair regressions where authorized.

## Definition of completion
All seven phases must have evidence-backed acceptance. A phase cannot be marked complete based only on documentation or static code review where live validation is required.
