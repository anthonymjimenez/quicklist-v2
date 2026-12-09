import {
  IoAddSharp,
  IoPencilSharp,
  IoReloadCircleSharp,
  IoTrashSharp,
} from "react-icons/io5";
import IconButton from "../components/icon-button";
import { useAppState } from "../state/app-state";

const ItemIcons = ({ setEdit, setItemModal, setDeleteItemModal, item }) => {
  const { autoUpdateItem } = useAppState();

  return (
    <div className="icon-actions">
      <IconButton label="Update price and stock" onClick={() => autoUpdateItem(item._id)}>
        <IoReloadCircleSharp />
      </IconButton>
      <IconButton label="Edit item" onClick={() => setEdit((edit) => !edit)}>
        <IoPencilSharp />
      </IconButton>
      <IconButton label="Add to or remove from lists" onClick={() => setItemModal(true)}>
        <IoAddSharp />
      </IconButton>
      <IconButton label="Delete item" onClick={() => setDeleteItemModal(true)}>
        <IoTrashSharp />
      </IconButton>
    </div>
  );
};

export default ItemIcons;
