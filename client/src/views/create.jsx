import ItemForm from "../forms/create-form-tabs";
import { useAppState } from "../state/app-state";
import CategoryList from "../containers/category-list";
const Create = () => {
  const { newlyUpdatedCategories } = useAppState();

  return (
    <>
      <h3 className="mb-2">Add new Item</h3>
      <ItemForm />
      {newlyUpdatedCategories.length > 0 && (
        <h3 className="mt-2">Newly Updated </h3>
      )}

      <CategoryList categories={newlyUpdatedCategories} />
    </>
  );
};
export default Create;
