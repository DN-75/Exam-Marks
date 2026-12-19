# Content copy

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: 02_domain-and-rules.md, 05_api-and-pages.md  
> Read this when: Adding visible text to a page, form, dialog, or status message

## Voice

- Use plain, direct English, UK spelling, and sentence case for labels and buttons.
- Use specific actions such as **Save grades** and **Publish final rankings**.
- Use **Current GPA (CGPA)** for the overall metric and **Selection GPA** for the score used by a specialist stream.
- Describe the estimator's results as unofficial. Use **Live estimates** and **Published results** to distinguish the two stages.
- Text in braces is dynamic. Insert the value from the current record or screen state.

## Shared copy

| Element | Text |
|---|---|
| App name | CSE 24 Stream Placement Estimator |
| Navigation | Dashboard · Rankings · Admin · Register · Sign in · Sign out |
| Loading | Loading… |
| Retry action | Try again |
| Signed-in home link after access denied | Back to your start page |
| Cohort status labels | Setup · Open · Closed · Published |
| Live results label | Live estimates |
| Published results label | Published results |
| Publication time | Published on {date and time} |
| Results notice | Placements are unofficial estimates based on student submissions. |
| Stream names | Data Science & Engineering (DSE) · Cyber Security · Integrated Computer Engineering (ICE) · Main |
| Grade selector before a choice | Select a grade |
| Shared module label | Semesters {first semester} and {second semester} |
| Grade option labels | Use the grade codes from the domain grading table. Show the meanings of `I-we`, `I-ca`, `N`, and `W` in the grade help. |
| Unreleased grade option and read-only label | Awaiting result |
| Medical absence option and read-only label | Medical absence |
| Grade help | `I-we` means incomplete written exam. `I-ca` means incomplete continuous assessments. `N` means academic concession. `W` means withdrawn. Medical absence counts as zero points and includes the module’s credits in your GPA. |
| Current GPA definition | Current GPA (CGPA) is the average of the Semester GPAs through Semester 3. |
| Ranking precision help | GPAs are shown to two decimal places. Ranks use the full calculated values. |
| GPA or rank with no calculable score | Unavailable |
| Own rank row | You |
| Classmate row when both identifiers are hidden | Student |
| Pending placement | Pending |
| Pending due to a cutoff tie | Applicants are tied at the cutoff. The affected seats are unassigned. |
| Pending due to an unavailable score | The selection GPA is unavailable. |
| Back link from a stream list | Back to cohort rankings |
| Cancel action in a dialog | Cancel |

## Error messages

| Error code | Message |
|---|---|
| `AUTH_REQUIRED` | Sign in to continue. |
| `FORBIDDEN` | You don’t have permission to access this page or make this change. |
| `INTERNAL_ERROR` | Something went wrong. Try again. |
| `INVALID_INPUT` | Check the highlighted fields and try again. |
| `REGISTRATION_UNAVAILABLE` | This index number is unavailable for registration. Check your index number or sign in if you already have an account. |
| `SUBMISSIONS_CLOSED` | Submissions are closed. Students with accounts can still view their results. |
| `INVALID_CREDENTIALS` | The login identifier or password is incorrect. Check both and try again. |
| `RATE_LIMITED` | Too many sign-in attempts. Wait a moment and try again. |
| `STATE_CONFLICT` | The submission status has changed. Review the current status and available actions. |
| `READINESS_CHANGED` | The submission counts have changed. Review the updated counts before closing. |
| `GRADE_FORM_STALE` | Your grades changed since you opened this form. Reload the saved grades, then review and reapply your changes. |
| `ACCOUNT_NOT_FOUND` | We couldn’t find a registered student with that index number. Check the index number and try again. |

## /

| Element or state | Text |
|---|---|
| Loading | Opening your start page… |
| Session error | We couldn’t open your start page. Try again. |
| Error action | Try again |

The route redirects after resolving the session. Use the loading and error text when those states are visible.

## /register

| Element or state | Text |
|---|---|
| Heading | Create your account |
| Instructions | Enter your details and grades for Semesters 1–3. Use the grades on your results sheet. |
| Rank-list visibility before registration | Signed-in classmates can see your GPA, rank and estimated or published placement. Your index number is shown by default. Admins choose whether names and index numbers appear. Only you can see your individual module results. |
| Curriculum coverage | This estimator supports the standard Semester 1–3 modules. If your transcript uses a different module set, its results are outside this release. |
| Unreleased results | If a module grade has yet to be released, select Awaiting result. You can enter the grade while submissions are open. Any complete GPA or rank that needs it will show as Unavailable. Your dashboard can show a provisional GPA from the grades you’ve entered. |
| Account fields | Name · Index number · Password |
| Password help | Use 8 to 128 characters. |
| Index number help | Enter six digits followed by a letter. |
| Grades section | Grades for Semesters 1–3 |
| Grade groups | Semester 1 · Semester 2 · Semester 3 · Shared modules |
| Shared modules help | Enter the grade once for a module that spans two semesters. |
| Module label | {module code} {module name} |
| Submit action | Create account |
| In progress | Creating your account… |
| Catalog loading | Loading the module list… |
| Catalog error | We couldn’t load the module list. Try again. |
| Registration before opening | Registration hasn’t opened yet. Check back later. |
| Registration after closure | Registration is closed. If you already have an account, you can sign in. |
| Sign-in link | Already have an account? Sign in |
| `RATE_LIMITED` at registration | Too many registration attempts from this connection. Wait a few minutes and try again. |

| Field validation | Text |
|---|---|
| Name missing | Enter your name. |
| Index number missing | Enter your index number. |
| Index number format | Enter an index number with six digits followed by a letter. |
| Password missing | Enter a password. |
| Password length | Enter a password with 8 to 128 characters. |
| Missing grade | Choose a result option for {module name}. |
| Invalid grade | Choose an option from the list for {module name}. |

## /sign-in

| Element or state | Text |
|---|---|
| Heading and submit action | Sign in |
| Login identifier label | Index number or admin login |
| Password label | Password |
| Student instruction | Students sign in with their index number and password. |
| Registration link | Need an account? Register |
| After successful registration | Your account is ready. Sign in with your index number and password. |
| In progress | Signing in… |
| Identifier missing | Enter your index number or admin login. |
| Password missing | Enter your password. |

Use the shared `INVALID_CREDENTIALS` and `RATE_LIMITED` messages for sign-in errors.

## /dashboard

| Element or state | Text |
|---|---|
| Heading | Dashboard |
| Grade section | Your grades |
| Privacy help | Your individual grades are visible only to you. |
| GPA section | Your GPAs and ranks |
| GPA and rank labels | Semester 1 GPA · Semester 2 GPA · Semester 3 GPA · Current GPA (CGPA) · Cohort rank |
| Current GPA calculation heading | How Current GPA is calculated |
| Current GPA formula | (Semester 1 GPA + Semester 2 GPA + Semester 3 GPA) ÷ 3 |
| Current GPA precision help | Each semester has equal weight. We use the unrounded semester GPAs and round the result to two decimal places. |
| Current GPA unavailable help | All three semester GPAs are needed for this calculation. |
| Provisional GPA section | Provisional GPAs |
| Provisional GPA labels | Provisional Current GPA (CGPA) · Provisional Semester {semester} GPA |
| Provisional GPA help | Based on your saved results so far. Provisional GPAs are for your reference. |
| Grade edit action | Edit grades |
| Grade save action | Save grades |
| Grades saving | Saving grades… |
| Grades saved | Grades saved. Your GPAs have been updated. |
| Unreleased results while Open | Enter released grades before submissions close so we can calculate the affected complete GPAs and ranks. |
| Unreleased results after closure | The affected complete GPAs and ranks are unavailable because these results were still awaiting release when submissions closed. |
| Grade save error | We couldn’t save your grades. Try again. |
| Reload after an outdated grade form | Reload saved grades |
| Stream section | Your stream choice |
| Selection GPA section | Your stream selection GPAs |
| Cyber Security calculation | Add up grade points × credits for CS modules in Semesters 1–3, then divide by their total included credits. |
| ICE calculation | Add up grade points × credits for CS modules in Semesters 2–3, then divide by their total included credits. |
| DSE calculation | Add the unrounded Semester 1 and Semester 2 GPAs and divide by 2. Each semester has equal weight. |
| Selection GPA credit help | For the CS calculations, Communication Skills (CS2953) counts for {credits} in {semester assignments}. Use the saved curriculum for a Published cohort. Medical absence keeps the module’s credits at zero points. N and W credits are excluded. |
| Unavailable selection GPA help | A score is unavailable when a required result is pending or a required calculation has no included credits. |
| Stream instructions while Open | Choose a stream. You can change your choice until submissions close. |
| Stream selector before a choice | Select a stream |
| No submitted preference | You haven’t chosen a stream yet. Your current estimate uses Main. |
| Stream choice missing at save | Choose one stream. |
| Stream save action | Save stream choice |
| Stream choice saving | Saving your stream choice… |
| Stream choice saved | Stream choice saved. Your estimate has been updated. |
| Stream choice save error | We couldn’t save your stream choice. Try again. |
| Estimated placement label | Estimated placement |
| Placement after publication | Published placement |
| Submissions Closed | Submissions are closed. Your grades and stream choice are now read-only. |
| Waiting for publication | The final rankings are awaiting publication. |
| Cohort link | View cohort rankings |
| Loading | Loading your dashboard… |
| Load error | We couldn’t load your dashboard. Try again. |

Use the registration grade labels and validation messages during grade edits. Use the shared results notice, pending reason, and unavailable score messages where applicable.

## /rankings

| Element or state | Text |
|---|---|
| Heading | Cohort rankings |
| Criterion control | Rank by |
| Criteria | Semester 1 GPA · Semester 2 GPA · Semester 3 GPA · Current GPA (CGPA) |
| Table headers | Rank · Student · Name · Index number · GPA · Estimated stream (Open) or Stream placement (Published) |
| Stream tab group heading | Stream rankings |
| Stream tab labels | DSE · Cyber Security · ICE · Main |
| Stream tab count | {count}, announced as {count} students or 1 student |
| Setup | Rankings will appear once submissions open. |
| Empty while Open | No rankings yet. They will appear when students submit their grades. |
| Closed and awaiting publication | Submissions are closed. Check back once the final rankings are published. |
| Published with no entries | No student results were included in this publication. |
| Loading | Loading cohort rankings… |
| Load error | We couldn’t load the cohort rankings. Try again. |

Use Student rankings as the accessible name for the detailed ranking table. Use only the identity columns allowed by the shared visibility settings. When both are off, use the Student column and label classmate rows **Student**. Use the shared results notice and GPA precision help.

## /streams/[stream]

| Element or state | Text |
|---|---|
| Heading | {stream name} rankings |
| Specialist criterion control | Rank by |
| Specialist criteria | Selection GPA · Semester 3 CGPA |
| Selection GPA help | When applications exceed available seats, the estimator uses this score to rank applicants. |
| Specialist table headers | Rank · Student · Name · Index number · Selection GPA · Semester 3 CGPA |
| Main table headers | Rank · Student · Name · Index number · Semester 3 CGPA |
| Main criterion label | Ranked by Semester 3 CGPA |
| Setup | Rankings will appear once submissions open. |
| Closed and awaiting publication | Stream rankings will appear once the final results are published. |
| Live stream scope | This list shows students currently estimated to place in {stream name}. |
| Open with no estimated placements | No students are currently estimated to place in {stream name}. |
| Published with no assigned students | No students were placed in {stream name}. |
| Unknown stream | Stream not found. Choose a stream from the cohort rankings. |
| Loading | Loading stream rankings… |
| Load error | We couldn’t load the stream rankings. Try again. |

Apply the same row labels, identity column rules, results notice, and precision help as the cohort list. Use the shared Back to cohort rankings link.

## /admin

| Element or state | Text |
|---|---|
| Heading | Admin |
| Visibility section | Rank list visibility |
| Visibility help | These settings apply to the cohort rankings and all stream rankings. |
| Visibility settings | Show names · Show index numbers |
| Visibility save action | Save visibility settings |
| Visibility saving | Saving visibility settings… |
| Visibility saved | Rank list visibility updated. |
| Submission and publication section | Submissions and publication |
| Closed time | Closed on {date and time} |
| Setup | Submissions haven’t opened yet. |
| Readiness heading | Submission counts |
| Registration count | Registered students · {registered} of {roster size} |
| Missing preferences | Students without a stream choice · {count} |
| Unreleased results | Module results awaiting release · {count} |
| Missing preference help | Students without a stream choice will default to Main. |
| Close action and dialog title | Close submissions |
| Close confirmation | Review the counts before closing. While submissions are closed, students can’t register or edit grades or stream choices. You can reopen submissions before publishing. |
| Closing | Closing submissions… |
| Closure success | Submissions closed. Review the placement preview before publishing. |
| Reopen action and dialog title | Reopen submissions |
| Reopen confirmation | Students will be able to register and edit grades and stream choices again. Close submissions again to get a new publication preview. |
| Reopening | Reopening submissions… |
| Reopen success | Submissions reopened. |
| Preview heading | Placement preview |
| Included students | Students included · {count} |
| Stream placement count | {stream name} · {count} |
| Pending cutoff count | Pending due to a cutoff tie · {count} |
| Pending score count | Pending due to an unavailable selection GPA · {count} |
| Empty preview | This publication would include no student results. |
| Preview error | We couldn’t load the placement preview. Try again before publishing. |
| Publish action and dialog title | Publish final rankings |
| Publication confirmation | Publish the fixed cohort and stream rankings, including pending placements. Published GPAs, ranks, and placements are permanent. |
| Publishing | Publishing final rankings… |
| Publication success | Final rankings published. |
| Publication failure | We couldn’t publish the final rankings. Try again. |
| Promotion section and action | Grant admin access |
| Promotion field | Student index number |
| Promotion help | Admins can close or reopen submissions, publish rankings, change rank list visibility, and grant admin access to other students. |
| Promotion in progress | Granting admin access… |
| Promotion success | Admin access granted to {index number}. |
| Existing admin | {index number} already has admin access. |
| Loading | Loading admin controls… |
| Load error | We couldn’t load admin controls. Try again. |

Use the shared **Cancel** action in confirmations and the registration index-number messages for promotion field validation. Apply `ACCOUNT_NOT_FOUND` when the index has no registered account.
