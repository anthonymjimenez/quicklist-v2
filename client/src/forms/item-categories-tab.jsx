import { useState } from "react";
import { Button, Form } from "reactstrap";
import AddCategories from "../form-components/add-categories";

// The add and remove tabs differ only in which lists they offer and what they save.
const ItemCategoriesTab = ({ item, categories, save, onSaved }) => {
  const [selected, setSelected] = useState([]);

  const submit = async (e) => {
    e.preventDefault();
    if (await save({ id: item._id, categories: selected })) onSaved();
  };

  return (
    <Form onSubmit={submit}>
      <AddCategories categories={categories} selected={selected} setSelected={setSelected} />
      <Button>Submit</Button>
    </Form>
  );
};

export default ItemCategoriesTab;
