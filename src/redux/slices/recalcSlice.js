import { createSlice } from '@reduxjs/toolkit';

/**
 * "Configuration changes detected — recalculate?" state — port of Angular's
 * EmissionApiService.isChangesDetected + recalculatePopup(). Pages that change calculation inputs
 * (GHG Setup tabs) call `markChangesDetected()` after a save/delete; when the user leaves such a
 * page it calls `requestRecalcPrompt()`, and the layout-level <RecalculatePrompt /> asks whether to
 * recalculate. Either answer clears the flag, as Angular does. See docs/GHG_setup/README.md GS-1.
 */
const recalcSlice = createSlice({
  name: 'recalc',
  initialState: { changesDetected: false, promptOpen: false },
  reducers: {
    markChangesDetected(state) {
      state.changesDetected = true;
    },
    requestRecalcPrompt(state) {
      if (state.changesDetected) {
        state.promptOpen = true;
      }
    },
    closeRecalcPrompt(state) {
      state.promptOpen = false;
      state.changesDetected = false;
    },
    // Logout / session end (Angular's InactivityService resets the flag).
    clearRecalc(state) {
      state.promptOpen = false;
      state.changesDetected = false;
    },
  },
});

export const { markChangesDetected, requestRecalcPrompt, closeRecalcPrompt, clearRecalc } =
  recalcSlice.actions;

export const selectRecalcPromptOpen = (state) => state.recalc.promptOpen;

export default recalcSlice.reducer;
