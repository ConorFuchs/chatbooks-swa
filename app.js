const express = require('express');
const{db, initDatabase } = require('./database/database');
const app = express();
const PORT = 3000;
//set up ejs
app.set('view engine', 'ejs');

//middleware for parsing data
app.use(express.urlencoded({extended: false}));
//for css/js/images
app.use(express.static('public'));

//home
app.get('/', (req, res) => {
    res.send('<h1>Welcome to Chatbooks</h1> <p>Book discussion app running</p>');
});

//initialise database
initDatabase();

//start server
app.listen(PORT, () =>{
    console.log('Running on http://localhost:3000');
});