# Notes for agents

## Facts confirmed by the owner

- **The 8-bit CPU ran on a physical Basys 3 FPGA board.** The owner confirmed this on
  2026-09-14. Do not remove or soften the Basys 3 claim on the site, the resume, or the
  `cpu-design` repo docs.
- The Sky130 GDS is project-deck verified only. No chip has been fabricated or foundry
  signed off.
- If the owner states a fact about their own work, take it as true. Do not go verify it.

## Resume

- The site offers two resumes from a Resume dropdown: software and hardware. Sources are
  `resume/SetlurBhrugu_resume_software.tex` and `resume/SetlurBhrugu_resume_hardware.tex`,
  copied from the owner's working copies in `~/resume/`. Build with `tectonic`, then copy
  each PDF to the repo root and `resume/`. Each must stay one page.
- `tests/portfolio-content.test.js` pins both PDFs' SHA-256, so update it after every rebuild.
- Plain hyphens are deliberate for ATS parsing. Do not change them to en or em dashes.
