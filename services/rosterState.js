export const rosterState = {
  assignments: [],
  unfilled: []
};

export function resetRosterState() {
  rosterState.assignments = [];
  rosterState.unfilled = [];
}