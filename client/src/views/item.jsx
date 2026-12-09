import { useState } from "react";
import { useParams } from "react-router";
import ErrorMessage from "../components/error-message";
import ItemShow from "../components/item-show";
import ItemIcons from "../containers/item-icons";
import EditItemForm from "../forms/edit-item-form";
import DeleteItemModal from "../modals/delete-item-modal";
import ItemModal from "../modals/item-modal";
import { ERROR_SCOPE, useAppState } from "../state/app-state";

const Item = () => {
  const { id } = useParams();
  const { ready, items, categories, loading, errorFor } = useAppState();
  const [edit, setEdit] = useState(false);
  const [itemCategoriesModal, setItemCategoriesModal] = useState(false);
  const [deleteItemModal, setDeleteItemModal] = useState(false);
  const item = items.find(({ _id }) => _id === id);

  if (!ready) return null;
  if (!item) return <p>This item isn't available.</p>;

  const itemCategories = categories.filter(({ _id }) => item.categories.includes(_id));

  return (
    <div>
      <ErrorMessage message={errorFor(ERROR_SCOPE.ITEM)} />
      {edit ? (
        <EditItemForm item={item} setEdit={setEdit} />
      ) : (
        <ItemShow
          item={item}
          loading={loading}
          itemCategories={itemCategories}
          actions={
            <ItemIcons
              setEdit={setEdit}
              setDeleteItemModal={setDeleteItemModal}
              setItemModal={setItemCategoriesModal}
              item={item}
            />
          }
        />
      )}
      {itemCategoriesModal && (
        <ItemModal item={item} setModal={setItemCategoriesModal} modal={itemCategoriesModal} />
      )}
      {deleteItemModal && (
        <DeleteItemModal
          setModal={setDeleteItemModal}
          modal={deleteItemModal}
          itemId={item._id}
        />
      )}
    </div>
  );
};

export default Item;
