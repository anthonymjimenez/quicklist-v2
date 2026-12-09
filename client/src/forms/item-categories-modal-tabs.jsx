import { useState } from "react";
import { Nav, NavItem, NavLink, TabContent, TabPane } from "reactstrap";
import ErrorMessage from "../components/error-message";
import { ERROR_SCOPE, useAppState } from "../state/app-state";
import ItemCategoriesTab from "./item-categories-tab";

const ItemCategoriesModalTabs = ({ item, onSaved }) => {
  const [activeTab, setActiveTab] = useState("1");
  const { categories, addItemCategories, removeItemCategories, errorFor } = useAppState();
  const isIn = ({ _id }) => item.categories.includes(_id);

  return (
    <div>
      <Nav tabs>
        <NavItem>
          <NavLink
            className={activeTab === "1" ? "active" : ""}
            onClick={() => setActiveTab("1")}
          >
            Add Item To Categories
          </NavLink>
        </NavItem>
        <NavItem>
          <NavLink
            className={activeTab === "2" ? "active" : ""}
            onClick={() => setActiveTab("2")}
          >
            Remove Item From Categories
          </NavLink>
        </NavItem>
      </Nav>
      <TabContent activeTab={activeTab}>
        <TabPane tabId="1">
          <ItemCategoriesTab
            item={item}
            categories={categories.filter((category) => !isIn(category))}
            save={addItemCategories}
            onSaved={onSaved}
          />
        </TabPane>
        <TabPane tabId="2">
          <ItemCategoriesTab
            item={item}
            categories={categories.filter(isIn)}
            save={removeItemCategories}
            onSaved={onSaved}
          />
        </TabPane>
      </TabContent>
      <ErrorMessage message={errorFor(ERROR_SCOPE.ITEM)} />
    </div>
  );
};

export default ItemCategoriesModalTabs;
