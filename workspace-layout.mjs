const callStages=['review-spec','review-quality','implementation','requirements','discussion','verification','analysis','repair','design','tasks','planning'];
export function callGroup(id){return callStages.find(stage=>id.startsWith(stage+'-'))||'other';}
export const workspaceGuide=`# TeImMo workspace map

Keep business contracts, product code, executable acceptance and private execution evidence separate.
Existing repositories retain their established language/framework conventions. Do not create empty
folders or a product folder for each workflow stage. Design must show the chosen concrete file tree,
the responsibility of each module, and task/check ownership before implementation.

\`\`\`text
project/
  harness-spec/                   # durable, reviewable contract
    WORKSPACE.md                  # this map
    conversation.md, brief.md      # 01 discussion: answers, scope and open questions
    domain.json                   # business rules, sourced decisions, cases
    requirements.md               # 02 requirements: measurable AC IDs
    design.md                     # 03 design: module/file tree and interfaces
    tasks.md, checks.json          # 04 tasks: bounded files and executable checks
    analysis.md, traceability.json # 05 analysis: case/AC/task/check mapping
  src/                            # example product root; follow actual toolchain conventions
  tests/ or acceptance/           # executable product checks, not planning prose
  .agents/skills/teimmo-*/        # project-specific chat workflows
  .harness/                       # private local state; excluded from Git
    config.json, state.json       # routing, budgets, durable checkpoint
    report.html, report.json      # results across all stages
    calls/<stage>/<call-id>.*     # prompt, response and provider log per stage
    logs/<check-id>-*.log         # independently executed test evidence
    native/<call-id>/workspace/   # optional isolated Codex source snapshot
    archive/                      # previous change records when change runs
\`\`\`

06 approval freezes the contract/tests. 07 implementation and repair change approved product files.
08 verification executes checks; 09 review-spec and review-quality assess the result; 10 acceptance
requires complete/PASS with evidence matching source. Every stage reports its actual artifact paths.
No folder name or generated document alone proves that stage passed.

New projects use stageFolders:true for calls. Existing projects keep their recorded paths;
opting into stageFolders changes only future call locations, not prior evidence.
`;
