import { useState } from "react";
import { Button, Form, Input, InputGroup, Label } from "reactstrap";
import { useAppState } from "../state/app-state";

const EditCategoryForm = ({ category, setEdit }) => {
  const [title, setTitle] = useState(category.title);
  const { updateCategory } = useAppState();

  const submit = async (e) => {
    e.preventDefault();
    if (await updateCategory(category._id, { title })) setEdit(false);
  };

  return (
    <Form className="flex-grow-1" onSubmit={submit}>
      <Label for="rename-list" className="visually-hidden">
        List name
      </Label>
      <InputGroup>
        <Input id="rename-list" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button>Save</Button>
      </InputGroup>
    </Form>
  );
};

export default EditCategoryForm;
