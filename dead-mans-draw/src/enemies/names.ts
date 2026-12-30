/**
 * What people are called, and what they look like for it. The frontier was Black, Mexican, Chinese, Indigenous, Irish, German and a good deal
 * else, and so is this one. Where somebody comes from decides a name, a skin and a head of hair. It never decides a trade, a coat, a crime
 * or a nickname: those are chosen without looking.
 */
import type { BodyType } from '../types/appearance';

export interface Folk {
  /** How many of a hundred. */
  share: number;
  male: string;
  female: string;
  last: string;
  /** Weights for SKIN_TONES, light to dark. */
  skin: readonly number[];
  /** Weights for the six colours of hair that has not turned yet: black, dark brown, chestnut, auburn, ginger, straw. */
  hair: readonly number[];
}

/** Two-part names are written with an underscore. */
export const FOLK: Record<string, Folk> = {
  english: { share: 25,
    male: 'Silas Amos Ezra Jedediah Caleb Orrin Wendell Harlan Virgil Clement Barnaby Thaddeus Everett Linus Rufus Cyrus Abner Nathaniel Asa Hiram Lemuel Obadiah Percy Horace Luther Emmett Warren Jasper Leland Milo Dudley Ansel Chester Alden Merle Phineas',
    female: 'Abigail Harriet Prudence Cora Adelaide Matilda Winifred Constance Mercy Edith Lavinia Hester Olive Beatrice Florence Minerva Della Maud Charity Agnes Ida Louisa Eudora Philippa Mabel Verity',
    last: 'Crowe Thackeray Pruitt Haskell Birdsall Loomis Ketchum Wexford Tuttle Garrick Sprague Blackwood Pickett Hargrove Stroud Mapes Fenwick Yarrow Hobbs Larkin Cobb Dunstan Rook Farrow Tate Whitcomb Ormsby Peake Grubb Swann Harker Bellamy Croft Teague Ruddock Ames Holloway Bickford Slade Mercer',
    skin: [4, 5, 3, 0.6, 0, 0, 0, 0], hair: [1, 4, 5, 2, 1, 3] },
  black: { share: 20,
    male: 'Elijah Moses Isaiah Solomon Booker Nehemiah Prince Ephraim Augustus Samson Titus Reuben Israel Ransom Zachariah Abel Ulysses Frederick Isom Hezekiah Dock Lucius Anderson Primus',
    female: 'Josephine Hattie Delphia Mahala Ruth Viney Keziah Leah Naomi Clarissa Easter Georgia Lucinda Esther Pearl Rosetta Savannah Henrietta Tempie Zora',
    last: 'Freeman Carter Tolliver Gaines Whitlock Mayfield Hollis Pettigrew Dupree Rutledge Merritt Banks Langston Beecham Purvis Sykes Ellison Fairchild Goodloe Hightower Justice Nash Redmond Bright Overton Singletary Vance Winfield Lyles Swift',
    skin: [0, 0, 0, 0.4, 2, 4, 5, 4], hair: [9, 2, 0, 0, 0, 0] },
  mexican: { share: 17,
    male: 'Refugio Anselmo Crescencio Eusebio Hilario Joaquín Lázaro Macario Nicanor Plácido Ramiro Severo Tiburcio Urbano Valentín Evaristo Fermín Leandro Benito Cipriano Gervasio Porfirio',
    female: 'Guadalupe Soledad Dolores Consuelo Remedios Esperanza Jacinta Inés Leocadia Marcelina Paz Rosario Trinidad Ysabel Catalina Eulalia Amparo Candelaria Petra Socorro',
    last: 'Salcedo Arredondo Baca Cárdenas Delgadillo Escamilla Fuentes Galindo Herrera Ibarra Jaramillo Ledesma Maldonado Navarrete Olguín Pacheco Quintana Rentería Sandoval Tafoya Urrutia Villaseñor Zaragoza Archuleta Trujillo Benavides',
    skin: [0, 0.6, 3, 5, 5, 2, 0.4, 0], hair: [7, 4, 0.8, 0, 0, 0] },
  irish: { share: 8,
    male: 'Cormac Declan Fintan Padraig Malachy Seamus Brendan Eamon Phelim Donal Colm Dermot Lorcan',
    female: 'Bridget Nuala Maeve Siobhan Oonagh Honora Kathleen Una Grania Rosaleen Nora',
    last: 'Kinsella Mulcahy Tierney Gallagher Dunphy Lafferty Rafferty Considine Sweeney Geraghty Brannigan Hanrahan McGinty Devlin Shaughnessy Fallon Moynihan Tully Corrigan Keane',
    skin: [6, 5, 1.5, 0, 0, 0, 0, 0], hair: [2, 3, 3, 3, 4, 1] },
  northern: { share: 10,
    male: 'Gottfried Klaus Dietrich Ulrich Lothar Anders Torsten Halvor Nils Sigurd Emil Konrad Matthias Rasmus Wenzel Casimir Bogdan',
    female: 'Hedwig Liesel Ingrid Astrid Gretchen Sigrid Wilhelmina Magda Annika Helga Elsbeth Katya Zofia Berta',
    last: 'Krause Vogel Steinbach Lindqvist Halvorsen Bergstrom Dahl Eberhardt Fuchs Grau Hoffstetter Jansson Kessler Metzger Nygaard Pfeiffer Rasmussen Schreiber Trautmann Zimmer Kowalski Novak Wisniewski Dvorak',
    skin: [6, 5, 1.5, 0, 0, 0, 0, 0], hair: [1, 3, 3, 1, 1, 5] },
  chinese: { share: 7,
    male: 'Jin_Wah Kwong_Lok Wing_Chung Bing_Kwan Kam_Shing Yuen_Tong Samuel Daniel Lok_Ming Shing_Yee Hon_Wai Joseph',
    female: 'Mei_Lan Yuk_Ling Siu_Fong Lin_Kiu Wai_Ngan Grace Kum_Ying Fong_Yee Martha Yin_Sheung',
    last: 'Chin Wong Lee Moy Lum Leong Yee Eng Jung Mar Gee Louie Tam Quong Hom Ng Woo Chiu',
    skin: [1, 4, 4, 2, 0.4, 0, 0, 0], hair: [10, 1, 0, 0, 0, 0] },
  native: { share: 8,
    male: 'Eli Levi Watie Thomas Albert Louis Peter Simon Wilson Johnson Washington Jesse George',
    female: 'Nancy Sally Lena Jennie Annie Minnie Susanna Rachel Lucy Polly Emma Lizzie',
    last: 'Harjo Fixico Yahola Tiger Walkingstick Bushyhead Youngbird Locust Tsosie Nez Begay Yazzie Chee Swimmer Redbird Blackfox Deere Cloud',
    skin: [0, 0, 1, 4, 5, 3, 0.4, 0], hair: [10, 1.5, 0, 0, 0, 0] },
  elsewhere: { share: 5,
    male: 'Achille Baptiste Lucien Narcisse Octave Mordecai Isidor Carmelo Domenico Habib Yusuf Jory Pasco Denzil Mattin',
    female: 'Celestine Delphine Marguerite Odette Solange Clothilde Golda Miriam Filomena Assunta Nadira Salma Tamsin Morwenna Maite',
    last: 'Boudreaux Landry Arceneaux Guidry Marchand Robichaux Duplessis Metoyer Levinson Adler Blum Ferrante Lombardi Khoury Haddad Maloof Pengelly Tregear Llewellyn Etcheverry Goyeneche',
    skin: [1, 3, 4, 3, 2, 1.5, 1, 0.5], hair: [5, 5, 3, 1, 0.5, 0.5] },
};
const split = (s: string): string[] => s.split(' ').map((n) => n.replaceAll('_', ' '));
export const firstNames = (folk: Folk, body: BodyType): string[] => split(folk[body]);
export const lastNames = (folk: Folk): string[] => split(folk.last);
