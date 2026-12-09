import { useState } from "react";
import { useParams } from "react-router";
import ErrorMessage from "../components/error-message";
import Loading from "../components/loading";
import CategoryIcons from "../containers/category-icons";
import ItemList from "../containers/item-list";
import UrlForm from "../form-components/url-form";
import EditCategoryForm from "../forms/edit-category-form";
import DeleteCategoryModal from "../modals/delete-category-modal";
import { ERROR_SCOPE, useAppState } from "../state/app-state";

const Category = () => {
  const { id } = useParams();
  const { ready, categories, errorFor, loading, postItem } = useAppState();
  const category = categories.find((cat) => cat._id === id);
  const [edit, setEdit] = useState(false);
  const [deleteCategoryModal, setDeleteCategoryModal] = useState(false);

  if (!ready) return null;
  if (!category) return <p>This list isn't available.</p>;

  return (
    <>
      <div className="page-header">
        {edit ? (
          <EditCategoryForm category={category} setEdit={setEdit} />
        ) : (
          <h1>{category.title}</h1>
        )}
        <CategoryIcons setEdit={setEdit} setDeleteModal={setDeleteCategoryModal} />
      </div>
      <UrlForm
        buttonText="Add item"
        onSubmit={(url) => postItem({ url, categories: [category._id] })}
      />
      <div className="my-3">
        <ErrorMessage message={errorFor(ERROR_SCOPE.ADD, ERROR_SCOPE.CATEGORY)} />
        <Loading loading={loading} />
      </div>
      {category.items.length === 0 ? (
        <p className="text-muted">Nothing saved here yet. Paste a product link above.</p>
      ) : (
        <ItemList items={category.items} />
      )}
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
