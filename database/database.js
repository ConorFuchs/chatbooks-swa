const sqlite3 = require('sqlite3').verbose();
const path = require('path');

//connect & create database file
const dbPath = path.join(__dirname, 'chatbooks.db');
const db = new sqlite3.Database(dbPath, (err) =>{
    if(err){
        console.error('Error connecting to the database', err.message);
    }else{
        console.log("Connected");
    }
});

//turn on foreign keys for db
db.run('PRAGMA foreign_keys = ON');

//inititalise tables and data
function initDatabase(){
    db.serialize(() => {
        //users
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    //books
    db.run(`
        CREATE TABLE IF NOT EXISTS books(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        description TEXT
        )
        `);

    //posts
    db.run(`
        CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        book_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (book_id) REFERENCES books(id)
        )
        `);
        
    //comments
    db.run(`
        CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        post_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (post_id) REFERENCES posts(id)
        )
        `);

    //put sameple books into the book tables

    db.get('SELECT COUNT(*) AS count FROM books', (err, row) => {
        if(err){
            console.error('Error checking books:', err.message);
            return;
        }

        if(row.count === 0){
            const sampleBooks = [
                [
                    'Game of Thrones',
                    'George R.R Martin',
                    'A fantasy novel following the kingdom of Westeros'
                ],

                [
                    'The Hobbit',
                    'J.R.R Tolkien',
                    'A fantasy adventure following Bilbo Baggins on a journey'
                ],

                [
                    'Harry Potter & The Philosophers Stone',
                    'J.K Rowling',
                    'Explore magical world of wizard Harry Potter'
                ],

                [
                    'The Hunger Games',
                    'Suzanne Collins',
                    'Dystopian novel where Katniss Everdeen enters The Hunger Games'
                ],

                [
                    'To Kill a Mockingbird',
                    'Harper Lee',
                    'A story following Scout Finch in a world of prejudice'
                ]
            ];

            const insertBook = db.prepare(`
                INSERT INTO books (title, author, description)
                VALUES (?, ?, ?)
                `);

            sampleBooks.forEach((book) => {
                insertBook.run(book);
            });

            insertBook.finalize();
            console.log('Sample books added')
        }
    });
    });
}

//export db and run init function
module.exports = {
    db,
    initDatabase
};