import jwt from "jsonwebtoken"

const protect = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader .startsWith("Bearer")) {
        return res.status(401).json({ message: "Please first login"});
    }

    const token = authHeader.split(" ")[1];

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { id: decoded.id };
        next();
    }catch (err) {
        return res.status(401).json({ message: "Session is expired, Login again!"});
    }
};

export default protect;
