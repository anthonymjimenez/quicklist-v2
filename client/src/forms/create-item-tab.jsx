import { Button, Form } from "reactstrap";
import { useState, useContext } from "react";
import { ItemContext } from "../context/Items/ItemContext";
import AddCategories from "../form-components/add-categories";
import CreateItem from "../form-components/create-item";

const CreateItemTab = ({ category = null, clearErrors }) => {
  let [categoryArray, setCategories] = useState([]);
  let [url, setUrl] = useState("");
  const { categories, postItem } = useContext(ItemContext);

  let post = async (e) => {
    e.preventDefault();
    clearErrors();

    const saved = await postItem({
      url: url,
      categories: categoryArray,
    });
    if (saved) setUrl("");
  };
  return (
    <Form onSubmit={(e) => post(e)}>
      <CreateItem setUrl={setUrl} url={url} />
      <AddCategories categories={categories} setCategories={setCategories} />
      <Button>Submit</Button>
    </Form>
  );
};

export default CreateItemTab;
