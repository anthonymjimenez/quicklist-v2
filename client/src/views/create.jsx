import CategoryList from "../containers/category-list";
import ItemForm from "../forms/create-form-tabs";
import { useAppState } from "../state/app-state";

const Create = () => {
  const { newlyUpdatedCategories } = useAppState();

  return (
    <>
      <div className="page-header">
        <h1>Add new item</h1>
      </div>
      <ItemForm />
      {newlyUpdatedCategories.length > 0 && (
        <>
          <h2 className="section-title">Newly updated</h2>
          <CategoryList categories={newlyUpdatedCategories} />
        </>
      )}
    </>
  );
};

export default Create;
