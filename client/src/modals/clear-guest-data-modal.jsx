import React, { useContext } from "react";
import { Button, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";
import { useHistory } from "react-router-dom";
import { ItemContext } from "../context/Items/ItemContext";

const ClearGuestDataModal = ({ close }) => {
  const { clearGuestData } = useContext(ItemContext);
  const history = useHistory();

  const confirm = async () => {
    await clearGuestData();
    close();
    history.push("/");
  };

  return (
    <Modal isOpen toggle={close}>
      <ModalHeader toggle={close}>Clear my data</ModalHeader>
      <ModalBody>
        This permanently erases every list and item saved in this browser.
      </ModalBody>
      <ModalFooter>
        <Button color="danger" onClick={confirm}>
          Erase everything
        </Button>
        <Button color="secondary" onClick={close}>
          Cancel
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default ClearGuestDataModal;
