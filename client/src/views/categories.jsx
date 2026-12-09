import { useContext } from "react";
import { Link } from "react-router-dom";
import CategoryList from "../containers/category-list";
import { ItemContext } from "../context/Items/ItemContext";

const Categories = () => {
  const { categories } = useContext(ItemContext);

  if (categories.length === 0) {
    return (
      <p>
        You don't have any lists yet. <Link to="/create">Create your first list</Link>.
      </p>
    );
  }

  return (
    <div>
      <CategoryList categories={categories} />
    </div>
  );
};

export default Categories;
