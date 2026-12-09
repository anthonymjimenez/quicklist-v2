import { useState } from "react";
import { Button, Form } from "reactstrap";
import CreateCategory from "../form-components/create-category";
import { useAppState } from "../state/app-state";

const CreateCategoryTab = () => {
  const { postNewCategory } = useAppState();
  const [title, setTitle] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (await postNewCategory({ title })) setTitle("");
  };

  return (
    <Form onSubmit={submit}>
      <CreateCategory setTitle={setTitle} title={title} />
      <Button>Create list</Button>
    </Form>
  );
};

export default CreateCategoryTab;
