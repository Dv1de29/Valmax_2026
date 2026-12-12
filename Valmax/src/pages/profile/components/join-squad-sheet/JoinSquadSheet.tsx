import { SingleFieldSheet } from '../single-field-sheet';

/** Same limit as the backend's `JoinSquadRequest` (fits a shared "VALMAX-7Q2K9F"). */
const MAX_CODE_LENGTH = 20;

export interface JoinSquadSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Joins by code; rejects with the API error (unknown code, squad full, …), which the sheet shows. */
  onJoin: (code: string) => Promise<void>;
}

/** Drawer where a user without a squad types a friend's squad code to join it. */
export function JoinSquadSheet({ visible, onClose, onJoin }: JoinSquadSheetProps) {
  return (
    <SingleFieldSheet
      visible={visible}
      onClose={onClose}
      showCloseButton
      title="Join with code"
      description="Ask a squad member for their 6-character squad code."
      label="Squad code"
      submitLabel="Join"
      emptyError="Enter the squad code."
      failureMessage="Couldn't join that squad. Please try again."
      fieldName="code"
      onSubmit={onJoin}
      inputProps={{
        placeholder: 'e.g. DEMO42',
        maxLength: MAX_CODE_LENGTH,
        autoCapitalize: 'characters',
        autoCorrect: false,
        autoComplete: 'off',
      }}
    />
  );
}
