import { useState } from "react";
import { useAppState } from "../state/app-state";
import { Form, Input, Button } from "reactstrap";

const EditCategoryForm = ({ category, setEdit }) => {
  const [title, setTitle] = useState(category?.title);
  const { updateCategory } = useAppState();
  return (
    <Form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await updateCategory(category._id, { title })) setEdit(false);
      }}
    >
      <h2>
        <Input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        ></Input>
      </h2>
      <Button>Submit</Button>
    </Form>
  );
};

export default EditCategoryForm;
