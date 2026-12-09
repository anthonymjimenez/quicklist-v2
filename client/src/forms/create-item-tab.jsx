import { useState } from "react";
import { Button, Form } from "reactstrap";
import AddCategories from "../form-components/add-categories";
import CreateItem from "../form-components/create-item";
import { useAppState } from "../state/app-state";

const CreateItemTab = () => {
  const [selected, setSelected] = useState([]);
  const [url, setUrl] = useState("");
  const { categories, postItem } = useAppState();

  const submit = async (e) => {
    e.preventDefault();
    if (await postItem({ url, categories: selected })) {
      setUrl("");
      setSelected([]);
    }
  };

  return (
    <Form onSubmit={submit}>
      <CreateItem setUrl={setUrl} url={url} />
      <AddCategories categories={categories} selected={selected} setSelected={setSelected} />
      <Button>Add item</Button>
    </Form>
  );
};

export default CreateItemTab;
