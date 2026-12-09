import { Button, Form } from "reactstrap";
import { useState, useContext } from "react";
import { ItemContext } from "../context/Items/ItemContext";
import CreateItem from "../form-components/create-item";

const AddItemFromCategory = ({ category = null, clearErrors }) => {
  let [url, setUrl] = useState("");

  const { postItem } = useContext(ItemContext);

  let post = async (e) => {
    e.preventDefault();
    clearErrors();
    const saved = await postItem({
      url: url,
      categories: [category._id],
    });
    if (saved) setUrl("");
  };
  return (
    <Form onSubmit={(e) => post(e)}>
      <CreateItem setUrl={setUrl} url={url} />
      <Button>Submit</Button>
    </Form>
  );
};

export default AddItemFromCategory;
