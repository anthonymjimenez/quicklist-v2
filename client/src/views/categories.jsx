import { Link } from "react-router";
import CategoryList from "../containers/category-list";
import { useAppState } from "../state/app-state";

const Categories = () => {
  const { ready, categories } = useAppState();

  if (!ready) return null;

  if (categories.length === 0) {
    return (
      <p>
        You don't have any lists yet. <Link to="/create">Create your first list</Link>.
      </p>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1>Your lists</h1>
      </div>
      <CategoryList categories={categories} />
    </>
  );
};

export default Categories;
