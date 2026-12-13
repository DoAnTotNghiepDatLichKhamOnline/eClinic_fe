import { useState } from "react";

/**
 * Guards a dismissive close (backdrop click, Escape) of a form the user has typed into.
 * `requestClose` closes at once when the form is untouched, and otherwise opens the discard
 * confirmation; render `<DiscardChangesDialog {...dialog} />` beside the modal.
 */
export function useDiscardGuard(dirty: boolean, close: () => void) {
  const [asking, setAsking] = useState(false);
  return {
    requestClose: () => (dirty ? setAsking(true) : close()),
    dialog: {
      isOpen: asking,
      onKeep: () => setAsking(false),
      onDiscard: () => {
        setAsking(false);
        close();
      },
    },
  };
}
