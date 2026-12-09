import { useId } from "react";
import { Button, UncontrolledTooltip } from "reactstrap";

// An icon needs a name for screen readers, and the tooltip shows it to everyone else.
const IconButton = ({ label, onClick, children }) => {
  const id = `icon-button-${useId().replaceAll(":", "")}`;

  return (
    <>
      <Button id={id} aria-label={label} onClick={onClick}>
        {children}
      </Button>
      <UncontrolledTooltip placement="top" target={id}>
        {label}
      </UncontrolledTooltip>
    </>
  );
};

export default IconButton;
