import path from 'path';
import CopyPlugin from 'copy-webpack-plugin';
import MiniCssExtractPlugin from 'mini-css-extract-plugin';
import webpack from 'webpack';
import 'webpack-dev-server';

const config: webpack.Configuration = {
    entry: {
        script: path.resolve(__dirname, 'src/content_scripts', 'script.ts'),
        popup: path.resolve(__dirname, 'src/popup', 'popup.ts'),
        background: path.resolve(__dirname, 'src/background', 'background.ts'),
    },
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: '[name].js',
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js',],
    },
    // resolveLoader: {
    //     modules:["node_modules",  path.resolve(__dirname, 'loaders'),]
    // },
    module: {
        rules: [
            {
                test: /\.html$/i,
                loader: "html-loader",
            },
            {
                test: /\.css$/,
                use: [
                    MiniCssExtractPlugin.loader,
                    'css-loader',
                ]
            },
            {
                test: /\.(jpg|jpeg|png|gif|woff|woff2|eot|ttf|svg)$/i,
                use: 'url-loader?limit=1024'
            },
            {
                test: /\.tsx?$/,
                use: [
                    {
                        loader: "ts-loader",
                    }
                ],
                exclude: /node_modules/
            },
        ],
    },
    plugins: [
        new CopyPlugin({
            patterns: [
                { from: './popup/popup.css', to: '.', context: 'src' },
                { from: './popup/popup.html', to: '.', context: 'src' },
                { from: './content_scripts/script.css', to: '.', context: 'src' },
                { from: '.', to: '.', context: 'public' }
            ]
        }),
        new MiniCssExtractPlugin({
            filename: '[name].css',
        })
    ],
    bail: true
};

export default config;



