// The title at the top of the screens before the game starts (joining and the lobby),
// with a button to open the board editor.
// Once the game has started, the table uses the whole screen instead, and its Undo and
// New game buttons are in the top right corner (see GameControls).

interface HeaderProps {
  onOpenBoardEditor: () => void;
}

export function Header({ onOpenBoardEditor }: HeaderProps) {
  return (
    <header>
      <h1>Capital</h1>
      <button className="quiet header-button" onClick={onOpenBoardEditor}>
        Board editor
      </button>
    </header>
  );
}
