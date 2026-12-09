import React from "react";
import { Button, ButtonGroup } from "reactstrap";

export const MODES = { GUEST: "Guest", MAIN: "Main" };

const ModeToggle = ({ mode, setMode }) => (
  <ButtonGroup size="sm" aria-label="App mode">
    {Object.values(MODES).map((option) => (
      <Button
        key={option}
        color="secondary"
        outline={mode !== option}
        aria-pressed={mode === option}
        onClick={() => setMode(option)}
      >
        {option}
      </Button>
    ))}
  </ButtonGroup>
);

export default ModeToggle;
