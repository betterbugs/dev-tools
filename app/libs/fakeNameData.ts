// Common first names and surnames per country, used by the fake name generator.
// Compiled by hand from widely used names. TODO before launch: check each list
// against an official or census source and record the source here.
// "female" and "male" mean the name is usually used that way in that country.
// Native spellings are written as Latin:Native.

export type NameCountry =
  | "US" | "GB" | "IN" | "DE" | "FR" | "ES" | "AU" | "CA" | "JP" | "BR";

export interface CountryNames {
  label: string;
  female: string;
  male: string;
  last: string;
}

export const NAME_DATA: Record<NameCountry, CountryNames> = {
  US: {
    label: "United States",
    female: "Emily Olivia Emma Ava Sophia Isabella Mia Charlotte Amelia Harper Evelyn Abigail Ella Elizabeth Camila Luna Sofia Avery Mila Aria Scarlett Penelope Layla Chloe Victoria Madison Eleanor Grace Nora Riley",
    male: "James Liam Noah Oliver Elijah William Benjamin Lucas Henry Alexander Mason Michael Ethan Daniel Jacob Logan Jackson Levi Sebastian Mateo Jack Owen Theodore Aiden Samuel Joseph John David Wyatt Matthew",
    last: "Carter Walker Smith Johnson Williams Brown Jones Garcia Miller Davis Rodriguez Martinez Hernandez Lopez Gonzalez Wilson Anderson Thomas Taylor Moore Jackson Martin Lee Perez Thompson White Harris Sanchez Clark Ramirez Lewis Robinson Young Allen King Wright",
  },
  GB: {
    label: "United Kingdom",
    female: "Amelia Olivia Isla Ava Ivy Freya Lily Florence Mia Willow Rosie Sophia Isabella Grace Daisy Sienna Poppy Elsie Emily Ella Evelyn Phoebe Sofia Evie Charlotte Harper Millie Matilda Maya Alice",
    male: "Oliver George Arthur Noah Muhammad Leo Oscar Harry Archie Jack Henry Charlie Freddie Theodore Thomas Finley Theo Alfie Jacob William Isaac Tommy Joshua James Lucas Alexander Arlo Roman Edward Elijah",
    last: "Clarke Hughes Smith Jones Williams Taylor Brown Davies Evans Thomas Wilson Johnson Roberts Robinson Thompson Wright Walker White Edwards Green Hall Wood Harris Lewis Martin Jackson Turner Hill Cooper Ward Morris Moore King Baker Harrison Morgan",
  },
  IN: {
    label: "India",
    female: "Priya:प्रिया Ananya:अनन्या Diya:दिया Aadhya:आध्या Saanvi:सान्वी Kavya:काव्या Meera:मीरा Isha:ईशा Pooja:पूजा Neha:नेहा Riya:रिया Shreya:श्रेया Aditi:अदिति Sneha:स्नेहा Divya:दिव्या Anjali:अंजलि Nisha:निशा Kiara:कियारा Myra:मायरा Sara:सारा Tanvi:तन्वी Swati:स्वाति Radhika:राधिका Lakshmi:लक्ष्मी Sunita:सुनीता Deepika:दीपिका Ishita:इशिता Mansi:मानसी Nandini:नंदिनी Payal:पायल",
    male: "Arjun:अर्जुन Aarav:आरव Vivaan:विवान Aditya:आदित्य Vihaan:विहान Ishaan:ईशान Rohan:रोहन Rahul:राहुल Amit:अमित Karan:करण Rajesh:राजेश Sanjay:संजय Vikram:विक्रम Ankit:अंकित Nikhil:निखिल Siddharth:सिद्धार्थ Ayaan:अयान Krishna:कृष्ण Kabir:कबीर Dhruv:ध्रुव Manish:मनीष Suresh:सुरेश Deepak:दीपक Harsh:हर्ष Yash:यश Varun:वरुण Gaurav:गौरव Pranav:प्रणव Akash:आकाश Mohit:मोहित",
    last: "Sharma:शर्मा Nair:नायर Patel:पटेल Singh:सिंह Kumar:कुमार Gupta:गुप्ता Reddy:रेड्डी Iyer:अय्यर Mehta:मेहता Shah:शाह Das:दास Verma:वर्मा Joshi:जोशी Rao:राव Chopra:चोपड़ा Kapoor:कपूर Malhotra:मल्होत्रा Bose:बोस Banerjee:बनर्जी Mukherjee:मुखर्जी Chatterjee:चटर्जी Pillai:पिल्लई Menon:मेनन Desai:देसाई Kulkarni:कुलकर्णी Mishra:मिश्रा Pandey:पांडेय Trivedi:त्रिवेदी Agarwal:अग्रवाल Bhat:भट्ट Jain:जैन Saxena:सक्सेना Sinha:सिन्हा Yadav:यादव Chauhan:चौहान Thakur:ठाकुर",
  },
  DE: {
    label: "Germany",
    female: "Anna Emma Mia Hannah Sophia Emilia Lina Marie Mila Ella Lea Clara Leni Luisa Johanna Frieda Ida Charlotte Laura Julia Katharina Lena Sarah Leonie Amelie Nele Paula Greta Helena Jana",
    male: "Lukas Ben Paul Jonas Finn Leon Noah Elias Felix Luis Henry Emil Theo Anton Maximilian Jakob Moritz David Julian Niklas Tim Jan Florian Tobias Sebastian Matthias Jürgen Günther Björn Sören",
    last: "Schneider Müller Schmidt Fischer Weber Meyer Wagner Becker Schulz Hoffmann Schäfer Koch Bauer Richter Klein Wolf Schröder Neumann Schwarz Zimmermann Braun Krüger Hofmann Hartmann Lange Schmitt Werner Krause Meier Lehmann Schmid Schulze Maier Köhler Herrmann König",
  },
  FR: {
    label: "France",
    female: "Léa Emma Jade Louise Alice Chloé Lina Mila Rose Ambre Anna Juliette Julia Inès Zoé Agathe Manon Camille Sarah Eva Lucie Clara Margaux Romane Charlotte Élise Noémie Océane Héloïse Maëlys",
    male: "Hugo Gabriel Léo Raphaël Louis Arthur Jules Maël Adam Lucas Noah Liam Sacha Paul Nathan Ethan Tom Théo Antoine Victor Mathis Enzo Clément Maxime Baptiste Romain Étienne Jérôme François Rémi",
    last: "Dubois Lefèvre Martin Bernard Thomas Petit Robert Richard Durand Moreau Laurent Simon Michel Lefebvre Leroy Roux David Bertrand Morel Fournier Girard Bonnet Dupont Lambert Fontaine Rousseau Vincent Muller Faure André Mercier Blanc Guérin Boyer Garnier Chevalier",
  },
  ES: {
    label: "Spain",
    female: "María Lucía Sofía Martina Paula Julia Daniela Valeria Alba Emma Carla Sara Noa Carmen Claudia Valentina Alma Ana Laura Marta Elena Irene Inés Rocío Nerea Cristina Pilar Ainhoa Begoña Mónica",
    male: "Javier Hugo Martín Lucas Mateo Leo Daniel Alejandro Pablo Manuel Álvaro Adrián David Mario Enzo Diego Marcos Izan Bruno Marco Antonio José Sergio Carlos Jorge Iván Raúl Rubén Andrés Víctor",
    last: "García López Martín Ruiz Rodríguez González Fernández Martínez Sánchez Pérez Gómez Jiménez Hernández Díaz Moreno Muñoz Álvarez Romero Alonso Gutiérrez Navarro Torres Domínguez Vázquez Ramos Gil Ramírez Serrano Blanco Molina Morales Suárez Ortega Delgado Castro Ortiz",
  },
  AU: {
    label: "Australia",
    female: "Chloe Charlotte Amelia Isla Olivia Mia Ava Grace Willow Matilda Ella Harper Hazel Ivy Lily Isabella Zoe Ruby Evie Sophie Sienna Frankie Georgia Lucy Sadie Mackenzie Piper Layla Poppy Billie",
    male: "Jack Oliver Noah Henry Leo William Theodore Charlie Hudson Luca Thomas Lucas Elijah Levi James Archie Hunter Harrison Arthur Lachlan Harvey Isaac Mason Cooper Ethan Riley Xavier Angus Flynn Darcy",
    last: "Wilson Thompson Smith Jones Williams Brown Taylor Nguyen Johnson Martin White Anderson Walker Harris Lee Ryan Robinson Kelly King Davis Wright Evans Roberts Green Hall Campbell Mitchell Young Allen Edwards Turner Stewart Murphy Kennedy Hughes McDonald",
  },
  CA: {
    label: "Canada",
    female: "Olivia Emma Charlotte Amelia Sophia Mia Chloe Ava Alice Isla Lily Florence Ella Léa Nora Zoey Hannah Abigail Maya Evelyn Rosalie Béatrice Juliette Sadie Violet Claire Leah Aurora Ellie Camille",
    male: "Liam Noah Oliver Theodore William Jack Leo Benjamin Thomas Logan Lucas Ethan Jacob Owen James Henry Nathan Hudson Félix Arthur Émile Gabriel Samuel Raphaël Jaxon Hunter Carter Wyatt Elliot Isaac",
    last: "Roy Tremblay Smith Brown Gagnon Martin Wilson MacDonald Johnson Taylor Campbell Anderson Leblanc Lee Jones White Williams Miller Thompson Gauthier Young Morin Wong Bouchard Scott Stewart Pelletier Lavoie Fortin Côté Bélanger Levesque Bergeron Girard Simard Fraser",
  },
  JP: {
    label: "Japan",
    female: "Yui:結衣 Himari:陽葵 Rin:凛 Akari:朱莉 Sakura:さくら Hina:陽菜 Mei:芽依 Tsumugi:紬 Mio:澪 Ichika:一花 Riko:莉子 Aoi:葵 Yuna:結菜 Miyu:美結 Kokona:心菜 Saki:咲希 Nanami:七海 Misaki:美咲 Honoka:穂香 Ayaka:彩花 Haruka:遥 Kaede:楓 Natsuki:菜月 Momoka:桃花 Shiori:詩織 Ayumi:歩美 Yuka:由佳 Emi:恵美 Kana:香奈 Mai:舞",
    male: "Haruto:陽翔 Ren:蓮 Minato:湊 Sota:蒼太 Yuma:悠真 Itsuki:樹 Riku:陸 Asahi:朝陽 Aoto:蒼 Yamato:大和 Hinata:陽向 Yuto:悠人 Kaito:海斗 Sora:蒼空 Haruki:春樹 Takumi:匠 Daiki:大輝 Shota:翔太 Kenta:健太 Ryota:亮太 Kazuki:和樹 Naoki:直樹 Tatsuya:達也 Kenji:健二 Hiroshi:浩 Takashi:隆 Kota:航太 Yusuke:祐介 Shun:駿 Ryo:涼",
    last: "Suzuki:鈴木 Sato:佐藤 Takahashi:高橋 Tanaka:田中 Ito:伊藤 Watanabe:渡辺 Yamamoto:山本 Nakamura:中村 Kobayashi:小林 Kato:加藤 Yoshida:吉田 Yamada:山田 Sasaki:佐々木 Yamaguchi:山口 Matsumoto:松本 Inoue:井上 Kimura:木村 Hayashi:林 Shimizu:清水 Yamazaki:山崎 Mori:森 Abe:阿部 Ikeda:池田 Hashimoto:橋本 Ishikawa:石川 Nakajima:中島 Maeda:前田 Fujita:藤田 Ogawa:小川 Goto:後藤 Okada:岡田 Hasegawa:長谷川 Murakami:村上 Kondo:近藤 Ishii:石井 Saito:斎藤",
  },
  BR: {
    label: "Brazil",
    female: "Ana Maria Helena Alice Laura Sophia Manuela Isabella Luísa Heloísa Cecília Maitê Júlia Valentina Liz Lorena Lívia Giovanna Beatriz Mariana Larissa Camila Fernanda Letícia Bruna Gabriela Amanda Rafaela Carolina Vitória",
    male: "Gabriel Miguel Arthur Heitor Theo Davi Gael Bernardo Samuel Noah Pedro Lorenzo Benício Matheus Lucas Joaquim Nicolas Rafael Henrique Gustavo Felipe João Guilherme Bruno Thiago Vinícius Eduardo Caio Otávio André",
    last: "Souza Lima Oliveira Silva Santos Rodrigues Ferreira Alves Pereira Gomes Costa Ribeiro Martins Carvalho Almeida Lopes Soares Fernandes Vieira Barbosa Rocha Dias Nascimento Andrade Moreira Nunes Marques Machado Mendes Freitas Cardoso Ramos Gonçalves Santana Teixeira Araújo",
  },
};
