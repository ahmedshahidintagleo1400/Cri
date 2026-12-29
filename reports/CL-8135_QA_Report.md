# QA Report: CL-8135 Hours of Operation

- **Environment:** QE, https://qeclarity.cri.com (account: Culver's)
- **Site:** Adrian MI - S Main St - 0321 (US/Eastern) · **Device:** SN_MHK_urldevice
- **Run:** 2026-12-16, 14:19–14:34 Eastern, manual run through Playwright MCP (Chrome)
- **Screenshots:** `screenshots/`

## Summary

| Total | Passed | Failed | Blocked |
|---|---|---|---|
| 27 | 25 | 1 | 1 |

**Defects:** 1 (minor). **Test data:** all removed. The device is back on "ALL day".

## Results

| TC | Jira | Scenario | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|
| C01 | CL-8136 | Hours of Operation column and button | Present on every row | Present | PASS | CL-8136_C01_hoo-column.png |
| C02 | CL-8136 | Button opens modal | Culver's types, with Add, Save and Cancel | 6 types listed | PASS | CL-8136_C01_hoo-column.png |
| C04 | CL-8136 | New row defaults | Enabled off, both timings 30 min | Enabled off, 30/30 | PASS | CL-8136_C04_C05_defaults.png |
| C05 | CL-8136 | Timing options | 0 min to 3 h in 30-min steps | 7 options (0–180 min) | PASS | CL-8136_C04_C05_defaults.png |
| C06 | CL-8136 | Blank name | "Name is required", Save disabled | As expected | PASS | CL-8136_C06_blank-name.png |
| C07 | CL-8136 | Duplicate name | Error on both rows, Save disabled | "Name must be unique" on both rows | PASS | CL-8136_C07_duplicate.png |
| C08 | CL-8136 | 101-character name | Stops at 100 | Stops at 100, saveable | PASS | none (checked in the page) |
| C09 | CL-8136 | "all DAY" vs "ALL day"; spaces only | Not in the AC | Rejected as duplicate; spaces-only shows "Name is required" | PASS (observed) | none |
| C10 | CL-8136 | CURDD types | Read-only | Name disabled, with tooltip | PASS | CL-8136_C01_hoo-column.png |
| C11 | CL-8136 | Cancel | Nothing saved | Unchanged on reopen | PASS | none |
| C12/C13 | CL-8136 | Edit name, Enabled and timings, then save and reload | Values kept | `_QA_AUTO_HOO_1`, enabled, 0/0 kept | PASS | CL-8136_C12_C13_saved-after-reload.png |
| C16 | CL-8136 | Disable an assigned type | Blocked, device named | Stays ticked; "In use and cannot be disabled. Assigned devices: SN_MHK_urldevice" | PASS | CL-8136_C16_disable-assigned-warning.png |
| C17 | CL-8136 | Delete an assigned type | Blocked, device named | "…is in use and cannot be deleted. Assigned devices: SN_MHK_urldevice" | PASS | CL-8136_C17_C18_delete-assigned-warning.png |
| C18 | CL-8136 | More than 5 devices: 5 names then "…" | 5 names, then "…" | No Culver's type has more than 5 devices (Drive Thru 1, Lobby 1) | BLOCKED | none |
| C19 | CL-8136 | Trash icon colour | Red | rgb(240, 73, 88) | PASS | CL-8136_C01_hoo-column.png |
| C15 | CL-8136 | Delete an unassigned type | Removed after save | Removed; site page no longer shows it | PASS | CLEANUP_site-after-type-deleted.png |
| D01 | CL-8138 | Edit Device dropdown | Present | Present, "ALL day" | PASS | CL-8138_D01_edit-device-hoo.png |
| D02 | CL-8138 | Options | Enabled types only | The 6 enabled types | PASS | none |
| D04 | CL-8138 | Add Device default | Blank | Blank | PASS | none (checked in the page) |
| D05 | CL-8138 | Assign, update, reload | Saved | `_QA_AUTO_HOO_1` after reload; reverted to "ALL day" | PASS | CL-8138_D05_assignment-persisted.png |
| S01 | CL-8201 | Sites › Hours of Operation | Page opens with all sites | /HoursOfOperation, 1,102 sites | PASS | CL-8201_S01_manage-hoo-page.png |
| S02 | CL-8201 | Expand site | First enabled type selected; Follow Default ticked; timings locked to customer values | `_QA_AUTO_HOO_1`; ticked; 0/0 greyed out | PASS | CL-8201_S02_adrian-expanded.png |
| S03 | CL-8201 | Day Open with no times | Save blocked | "Please enter valid opening and closing times for days marked as Open." | PASS | CL-8201_S03_open-without-times.png |
| S04 | CL-8201 | Save hours, reload | Kept | Wed 06:00–10:00, then 06:00–11:45 PM, kept | PASS | CL-8201_S04/S05 |
| M01 | CL-8141 | Outside hours: moon icon | Moon shown | Moon shown | PASS | CL-8141_S02_moon-icon-outside-hours.png |
| M02 | CL-8141 | Inside hours: no moon | No moon | No moon | PASS | CL-8141_S03_no-moon-inside-hours.png |
| M03 | CL-8141 | Moon tooltip | "Device is outside configured Hours of Operation." | "Outside hours of operation" | **FAIL** | CL-8141_S02_moon-icon-outside-hours.png |
| P01 | End to end | Outside hours (Wed 6–10 AM, now 2:27 PM, 0/0) | Preview black | Black | PASS | HOO_PREVIEW_P01_outside-hours_screen.png |
| P02 | End to end | Inside hours (Wed 6 AM–11:45 PM) | Preview shows content | Butterburgers menu board | PASS | HOO_PREVIEW_P02_inside-hours_screen.png |

## Defect

**CL-8141: moon icon tooltip text is wrong (minor).** Seen on 2026-12-15 and again on 2026-12-16.
1. Assign a type to SN_MHK_urldevice and set site hours that exclude the current time.
2. Open Devices and hover the moon icon in the Status column.

- **Expected:** "Device is outside configured Hours of Operation."
- **Actual:** "Outside hours of operation"

The text comes from `img[src*=moon-icon]` `title`.

## Notes
- The moon icon and the preview changed as soon as the site hours were saved; there was no wait for the player to poll.
- Preview current schedule opens a new tab (`/Demos/PreviewCurrentSchedule`). The screen is `iframe#iframe-screen1`. When outside hours it is fully black apart from a small grey player dot.
- Not tested:
  - device import/export (CL-8142) and site import/export (CL-8143);
  - player-level and multi-output behaviour (CL-8303, CL-8360);
  - overnight-closing warning;
  - site-level timing override;
  - customer without Hours of Operation (needs another account).

## Cleanup check
- Customer types: ALL day, DEL TESTING, Drive Thru, Late Night Drive Thru, Lobby & Dine In (same as before; `_QA_TEST_HOO` and `_QA_AUTO_HOO_1` deleted).
- SN_MHK_urldevice: ALL day.
- Adrian MI site: the test type's hours went away with the type. ALL day's existing hours were not touched.
