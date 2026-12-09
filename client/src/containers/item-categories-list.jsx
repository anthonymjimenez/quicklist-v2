import { Link } from "react-router";
import { Badge } from "reactstrap";

const ItemCategoriesList = ({ itemCategories }) => (
  <div className="item-lists">
    {itemCategories.map((category) => (
      <Link key={category._id} to={`/category/${category._id}`}>
        <Badge className="bg-secondary">{category.title}</Badge>
      </Link>
    ))}
  </div>
);

export default ItemCategoriesList;
