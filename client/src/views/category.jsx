import { useState } from "react";
import { useParams } from "react-router";
import { ERROR_SCOPE, useAppState } from "../state/app-state";
import ItemList from "../containers/item-list";
import AddItemFromCategory from "../forms/add-item-from-category";
import ErrorMessage from "../components/error-message";
import CategoryIcons from "../containers/category-icons";
import EditCategoryForm from "../forms/edit-category-form";
import DeleteCategoryModal from "../modals/delete-category-modal";
import Loading from "../components/loading";

const Category = () => {
  const { id } = useParams();
  const { ready, categories, errorFor, loading } = useAppState();

  const category = categories.find((cat) => cat._id === id);
  const [edit, setEdit] = useState(false);
  const [deleteCategoryModal, setDeleteCategoryModal] = useState(false);

  if (!ready) return null;
  if (!category) return <p>This list isn't available.</p>;

  return (
    <>
      <AddItemFromCategory category={category} />
      <ErrorMessage message={errorFor(ERROR_SCOPE.ADD, ERROR_SCOPE.CATEGORY)} />
      {loading && <Loading loading={loading} />}
      <h1>
        {" "}
        Category:{" "}
        {edit ? (
          <EditCategoryForm category={category} setEdit={setEdit} />
        ) : (
          <> {category?.title} </>
        )}{" "}
      </h1>
      <CategoryIcons
        setEdit={setEdit}
        setDeleteModal={setDeleteCategoryModal}
      />

      <ItemList items={category?.items} />
      {deleteCategoryModal && (
        <DeleteCategoryModal
          setModal={setDeleteCategoryModal}
          modal={deleteCategoryModal}
          categoryId={category._id}
        />
      )}
    </>
  );
};

export default Category;
