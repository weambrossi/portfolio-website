# Intent: profile honesty

The profile is the chatbot's only source, so a contradiction in it becomes a contradiction in an
answer. Ethan resolved three (Dec 2026); this change makes the profile say them, and a test keeps
them true.

1. The 2026 JPMorgan role was an internship. Profile entry and page both say "QA Liquidity Engineer Intern".
2. TrayPal's iOS app is Expo / React Native (checked in `traypal_mobile`). No entry calls it "native";
   `notyet-native-ios` still holds, because he has not built a native Swift app.
3. He has done HPC: `MPI-Microbenchmarking` is his, so the false `notyet-hpc` entry is removed and the
   project is added as `project-mpi-microbenchmarking`.

Out of scope: the page cards for projects (`src/projects.js` only had its iOS wording fixed).
Approved by: pending Ethan (decisions came from Ethan via the parent session).
