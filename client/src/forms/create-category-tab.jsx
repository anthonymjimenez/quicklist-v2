import { Button, Form } from "reactstrap";
import { ItemContext } from "../context/Items/ItemContext";
import { useState, useContext } from "react";
import CreateCategory from "../form-components/create-category";

const CreateCategoryTab = ({ clearErrors }) => {
  let { postNewCategory } = useContext(ItemContext);
  let [title, setTitle] = useState("");

  let post = async (e) => {
    e.preventDefault();
    clearErrors();

    const saved = await postNewCategory({ title: title });
    if (saved) setTitle("");
  };
  return (
    <Form onSubmit={(e) => post(e)}>
      <CreateCategory setTitle={setTitle} title={title} />
      <Button>Submit</Button>
    </Form>
  );
};

export default CreateCategoryTab;
