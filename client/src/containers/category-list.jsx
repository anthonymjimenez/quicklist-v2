import CategoryPreview from "./category-preview";

const CategoryList = ({ categories }) => (
  <div className="list-grid">
    {categories.map((category) => (
      <CategoryPreview category={category} key={category._id} />
    ))}
  </div>
);

export default CategoryList;
