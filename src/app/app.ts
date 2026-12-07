import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createWorker } from 'tesseract.js';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  // SEARCH PROPERTIES
  searchTerm: string = '';
  selectedProduct: any = null;
  searchMessage: string = '';

  // IMAGE UPLOAD PROPERTIES
  selectedFileName: string = '';
  selectedImage: string | null = null;

  // OCR PROPERTIES
  extractedText: string = '';
  isProcessing: boolean = false;
  ocrMessage: string = '';

  // NUTRITION AND ALLERGEN PROPERTIES
  nutritionInfo: any = null;
  allergens: string[] = [];

  // SAMPLE PRODUCT DATA
  products = [
    {
      name: 'Milk',
      calories: '120',
      sugar: '5g',
      protein: '8g'
    },
    {
      name: 'Chocolate',
      calories: '250',
      sugar: '25g',
      protein: '4g'
    },
    {
      name: 'Biscuits',
      calories: '180',
      sugar: '12g',
      protein: '3g'
    }
  ];

  // PRODUCT SEARCH
  searchProduct() {

    const searchValue = this.searchTerm.trim().toLowerCase();

    if (searchValue === '') {
      this.selectedProduct = null;
      this.searchMessage = 'Please enter a product name.';
      return;
    }

    this.selectedProduct = this.products.find(
      product => product.name.toLowerCase() === searchValue
    ) || null;

    if (this.selectedProduct) {
      this.searchMessage = '';
    } else {
      this.searchMessage =
        'Product not found. Try Milk, Chocolate or Biscuits.';
    }
  }

  // IMAGE UPLOAD AND OCR
  async onFileSelected(event: Event) {

    const input = event.target as HTMLInputElement;

    if (!input.files || input.files.length === 0) {
      return;
    }

    const file = input.files[0];

    if (!file.type.startsWith('image/')) {
      this.ocrMessage = 'Please select a valid image file.';
      return;
    }

    // Store file name
    this.selectedFileName = file.name;

    // Create image preview
    if (this.selectedImage) {
      URL.revokeObjectURL(this.selectedImage);
    }

    this.selectedImage = URL.createObjectURL(file);

    // Reset old results
    this.extractedText = '';
    this.nutritionInfo = null;
    this.allergens = [];

    this.isProcessing = true;
    this.ocrMessage = 'Reading product label...';

    let worker: any;

    try {

      // Create OCR worker
      worker = await createWorker('eng');

      // Extract text from image
      const result = await worker.recognize(file);

      this.extractedText = result.data.text;

      // Extract nutrition details
      this.extractNutrition(this.extractedText);

      // Detect allergens
      this.detectAllergens(this.extractedText);

      this.ocrMessage = 'Text extraction completed successfully!';

    } catch (error) {

      console.error('OCR Error:', error);

      this.ocrMessage =
        'Unable to read the image. Please try another image.';

    } finally {

      if (worker) {
        await worker.terminate();
      }

      this.isProcessing = false;
    }
  }

  // EXTRACT NUTRITION INFORMATION
  extractNutrition(text: string) {

    const caloriesMatch = text.match(
      /calories\s*[:\-]?\s*(\d+(?:\.\d+)?)/i
    );

    const proteinMatch = text.match(
      /protein\s*[:\-]?\s*(\d+(?:\.\d+)?\s*g?)/i
    );

    const sugarMatch = text.match(
      /(?:total\s+)?sugars?\s*[:\-]?\s*(\d+(?:\.\d+)?\s*g?)/i
    );

    const fatMatch = text.match(
      /(?:total\s+)?fat\s*[:\-]?\s*(\d+(?:\.\d+)?\s*g?)/i
    );

    this.nutritionInfo = {
      calories: caloriesMatch ? caloriesMatch[1] : 'Not found',
      protein: proteinMatch ? proteinMatch[1] : 'Not found',
      sugar: sugarMatch ? sugarMatch[1] : 'Not found',
      fat: fatMatch ? fatMatch[1] : 'Not found'
    };
  }

  // ALLERGEN DETECTION
  detectAllergens(text: string) {

    const commonAllergens = [
      'Milk',
      'Peanuts',
      'Tree Nuts',
      'Soy',
      'Wheat',
      'Gluten',
      'Eggs',
      'Fish',
      'Shellfish',
      'Sesame'
    ];

    const lowerText = text.toLowerCase();

    this.allergens = commonAllergens.filter(
      allergen => lowerText.includes(allergen.toLowerCase())
    );
  }

}