import { Link } from "react-router-dom";
import { Badge } from "reactstrap";

const ItemCategoriesList = ({ itemCategories }) => {
  return (
    <>
      {itemCategories.map((category) => (
        <Link
          key={category._id}
          style={{ textDecoration: "none" }}
          to={{
            pathname: `/category/${category._id}`,
          }}
        >
          {" "}
          <Badge className="bg-secondary">{category.title}</Badge>
        </Link>
      ))}
    </>
  );
};

export default ItemCategoriesList;
