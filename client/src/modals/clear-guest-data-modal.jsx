import { Button, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";
import { useNavigate } from "react-router";
import { useAppState } from "../state/app-state";

const ClearGuestDataModal = ({ close }) => {
  const { clearGuestData } = useAppState();
  const navigate = useNavigate();

  const confirm = async () => {
    await clearGuestData();
    close();
    navigate("/");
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
