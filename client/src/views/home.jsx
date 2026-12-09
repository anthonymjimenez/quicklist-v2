import { Link } from "react-router";
import ErrorMessage from "../components/error-message";
import ItemCard from "../components/item-card";
import Loading from "../components/loading";
import UrlForm from "../form-components/url-form";
import { ERROR_SCOPE, useAppState } from "../state/app-state";

const Home = () => {
  const { publicItem, errorFor, loading, getPublicItem } = useAppState();

  return (
    <div className="home-page">
      <div className="hero">
        <img className="hero-logo" src="https://i.imgur.com/jG1INcW.png" alt="Quicklist Icon" />
        <h1>Use web scraping technology to fetch and save items using nothing but URLS!</h1>
        <UrlForm buttonText="Submit" onSubmit={(url) => getPublicItem({ url })} />
        <div className="mt-3">
          <Loading loading={loading} />
        </div>
        <ErrorMessage message={errorFor(ERROR_SCOPE.PREVIEW)} />
      </div>
      {publicItem && (
        <div className="preview">
          <p className="text-center">
            Like it? <Link to="/create">Create a list</Link> to start saving items like this one.
          </p>
          <ItemCard item={publicItem} isPublic />
        </div>
      )}
    </div>
  );
};

export default Home;
