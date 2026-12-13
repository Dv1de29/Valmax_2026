import { SingleFieldSheet } from '../single-field-sheet';

/** Same limit as the backend's `CreateSquadRequest`. */
const MAX_NAME_LENGTH = 40;

export interface CreateSquadSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Creates the squad; rejects with the API error, which the sheet shows. */
  onCreate: (name: string) => Promise<void>;
}

/** Drawer where a user without a squad names a new one; they become its leader. */
export function CreateSquadSheet({ visible, onClose, onCreate }: CreateSquadSheetProps) {
  return (
    <SingleFieldSheet
      visible={visible}
      onClose={onClose}
      showCloseButton
      title="Create a squad"
      description="You'll lead it. Invite friends afterwards to earn an XP multiplier together."
      label="Squad name"
      submitLabel="Create squad"
      emptyError="Give your squad a name."
      failureMessage="Couldn't create your squad. Please try again."
      fieldName="name"
      onSubmit={onCreate}
      inputProps={{ placeholder: 'e.g. Nibiru Arena Crew', maxLength: MAX_NAME_LENGTH, autoCapitalize: 'words' }}
      hint={(name) => `${name.length}/${MAX_NAME_LENGTH}`}
    />
  );
}
