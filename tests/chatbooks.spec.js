const {test, expect} = require('@playwright/test');
//check book list shows on homepage
test('homepage displays book list', async ({page}) =>{
    await page.goto('http://localhost:3000');
    await expect(page.getByText('The Hobbit')).toBeVisible();

});

//check searching for a book shows right result
test('search finds existing book', async ({page}) => {
    await page.goto('http://localhost:3000');
    const searchBox= page.getByPlaceholder('Search book title or author');
    await searchBox.fill('Hobbit');
    await searchBox.press('Enter');
    await expect(page.getByText('The Hobbit')).toBeVisible();
});

//test that login form displays correct fields
test('login page displays the login form', async ({page}) =>{
    await page.goto('http://localhost:3000/login');
    await expect(page.locator('input[name="username"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
});