import jwt from "jsonwebtoken";
import authConfig from "../config/auth.js";

const authMiddleware = (req, res, next) => {
  let authToken;
  if (req.headers.authorization) {
    authToken = req.headers.authorization.split(" ")[1];
  } else {
    return res.status(401).json({ error: "Token not provided" });
  }

  try {
    jwt.verify(authToken, authConfig.secret, (error, decoded) => {
      if (error) {
        throw Error();
      }

      req.userId = decoded.id;
      req.userIsAdmin = decoded.admin;
    });
  } catch (_error) {
    return res.status(401).json({ error: "Token is invalid" });
  }

  return next();
};

export default authMiddleware;
